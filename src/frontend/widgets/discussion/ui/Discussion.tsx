'use client';

import styled from '@emotion/styled';
import { useState } from 'react';
import { ChevronDown, ThumbsUp } from 'lucide-react';
import { Avatar, useAccount } from '@/frontend/entities/account';
import { Comment } from '@/frontend/entities/comment';
import { PublishCommentForm } from '@/frontend/features/publish-comment';
import { Button } from '@/frontend/shared/ui';
import type { CommentData } from '@/shared/contracts';
import { useActivity } from '../model/activity';
import { threadsFor, sortedThreads, matches, type Sort, type Filters, type Thread } from '../model/threads';
import { CommentControls } from './CommentControls';

type Props = {
    id: number;
    comments: readonly CommentData[];
    compact?: boolean;
};

export function Discussion(props: Props) {
    const { account } = useAccount();
    return <DiscussionContent key={account?.id ?? 'guest'} {...props} />;
}

function DiscussionContent({ id, comments, compact }: Props) {
    const { account } = useAccount();
    const { activity, update } = useActivity(id);
    const [published, setPublished] = useState<CommentData>();
    const [sort, setSort] = useState<Sort>('top');
    const [filters, setFilters] = useState<Filters>({});

    const threads = threadsFor(comments, activity, account);
    const visible = new Set(threads.filter((thread) => matches(thread, filters)));
    const count = threads.reduce((sum, thread) => sum + 1 + thread.replies.length, 0);

    function publish(comment: CommentData) {
        update((prev) => ({ ...prev, added: [...prev.added, comment] }));
        setPublished(comment);
        setFilters({});
        setSort('newest');
    }

    return (
        <>
            <CommentControls
                count={count}
                linkTo={compact ? id : undefined}
                sort={sort}
                filters={filters}
                onSort={setSort}
                onFilter={(next) => {
                    setPublished(undefined);
                    setFilters(next);
                }}
                subscribers={comments.some((comment) => comment.subscribers !== undefined)}
            />
            {Object.keys(filters).length > 0 && (
                <Summary>
                    <span aria-live='polite'>
                        {visible.size ? `Showing ${visible.size} of ${threads.length} threads` : 'No matching comments'}
                    </span>
                    <Button variant='plain' onClick={() => setFilters({})}>
                        Clear filters
                    </Button>
                </Summary>
            )}
            <PublishCommentForm postId={id} onPublished={publish} />
            {sortedThreads(threads, sort).map((thread) => (
                <CommentThread
                    key={thread.key}
                    id={id}
                    thread={thread}
                    published={published}
                    onToggleReplies={() => setPublished(undefined)}
                    hidden={!visible.has(thread)}
                    onReply={(comment) => {
                        setPublished(comment);
                        update((prev) => ({ ...prev, added: [...prev.added, comment] }));
                        if (filters.replies === 'without') setFilters({});
                    }}
                    onLike={() =>
                        update((prev) => ({
                            ...prev,
                            liked: { ...prev.liked, [thread.key]: !prev.liked[thread.key] },
                        }))
                    }
                />
            ))}
        </>
    );
}

function CommentThread({
    id,
    thread,
    published,
    onToggleReplies,
    hidden,
    onLike,
    onReply,
}: {
    id: number;
    thread: Thread;
    published?: CommentData;
    onToggleReplies: () => void;
    hidden: boolean;
    onLike: () => void;
    onReply: (comment: CommentData) => void;
}) {
    const { account, openAuth } = useAccount();
    const [replying, setReplying] = useState(false);
    const [expanded, setExpanded] = useState(false);
    if (hidden && !replying) return null;
    const { comment, liked, replies } = thread;
    return (
        <Comment
            photo={comment.author ? <Avatar account={comment.author} /> : undefined}
            mine={thread.mine}
            comment={comment}
            hidden={hidden}
            fresh={!!comment.author && published?.id === comment.id}
        >
            <Responses>
                <div>
                    <Button
                        variant='plain'
                        aria-label={`Like comment by ${comment.name}`}
                        aria-pressed={liked}
                        onClick={onLike}
                    >
                        <ThumbsUp size={17} fill={liked ? 'currentColor' : 'none'} />
                        {liked && 1}
                    </Button>
                    {!replying && (
                        <Button variant='plain' onClick={() => (account ? setReplying(true) : openAuth())}>
                            Reply
                        </Button>
                    )}
                    {replies.length > 0 && (
                        <Button
                            variant='plain'
                            aria-expanded={expanded}
                            onClick={() => {
                                onToggleReplies();
                                setExpanded(!expanded);
                            }}
                        >
                            <ChevronDown size={16} />
                            {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
                        </Button>
                    )}
                </div>
                {replying && (
                    <PublishCommentForm
                        postId={id}
                        parentKey={thread.key}
                        onCancel={() => setReplying(false)}
                        onPublished={(value) => {
                            onReply(value);
                            setReplying(false);
                            setExpanded(true);
                        }}
                    />
                )}
                {expanded &&
                    replies.map((reply) => (
                        <Comment
                            mine={!!account && reply.author?.id === account.id}
                            photo={reply.author ? <Avatar account={reply.author} /> : undefined}
                            key={reply.id}
                            comment={reply}
                            fresh={published?.id === reply.id}
                        />
                    ))}
            </Responses>
        </Comment>
    );
}

const Responses = styled.div`
    margin: 4px 0 0 54px;
    > div:first-of-type {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
    }
    > div:first-of-type button {
        font-weight: 600;
        gap: 6px;
        font-size: 14px;
        padding: 0 6px;
        min-height: 36px;
        border-radius: 10px;
    }
    > div:first-of-type button:hover {
        background: var(--wash);
    }
    button[aria-pressed='true'] svg {
        color: var(--accent);
    }
    @media (prefers-reduced-motion: no-preference) {
        button[aria-expanded] svg {
            transition: transform var(--fast) var(--ease-out);
        }
    }
    button[aria-expanded='true'] svg {
        transform: rotate(180deg);
    }
    section {
        padding: 18px 0 0;
    }
    form {
        margin-top: 10px;
    }
    @media (max-width: 700px) {
        margin-left: 48px;
        form {
            margin-left: -48px;
            width: calc(100% + 48px);
        }
        section {
            margin-left: -12px;
        }
    }
`;
const Summary = styled.div`
    margin-bottom: 16px;
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
    font-size: 14px;
    color: var(--muted);
    button {
        color: var(--ink);
        font-weight: 600;
        text-decoration: underline;
        text-underline-offset: 3px;
    }
`;
