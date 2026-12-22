import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ChevronDown, ThumbsUp } from 'lucide-react';
import { Avatar, useAccount } from '@/frontend/entities/account';
import { Comment } from '@/frontend/entities/comment';
import { PublishCommentForm } from '@/frontend/features/publish-comment';
import { Button } from '@/frontend/shared/ui';
import type { CommentThreadProps } from '../model/types';
import * as S from './CommentThread.styles';

/** Держит открытую форму смонтированной даже при скрытии ветки фильтром. */
export function CommentThread({
    id,
    thread,
    published,
    onToggleReplies,
    hidden,
    onLike,
    likedReplies,
    replyCounts,
    onReply,
}: CommentThreadProps) {
    const t = useTranslations();
    const account = useAccount((state) => state.account);
    const openAuth = useAccount((state) => state.openAuth);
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
            <S.Responses>
                <div>
                    <Button
                        variant='plain'
                        aria-label={t('Comments.like', { name: comment.name })}
                        aria-pressed={liked}
                        onClick={() => onLike(thread.key)}
                    >
                        <ThumbsUp size={17} fill={liked ? 'currentColor' : 'none'} />
                        {thread.total || (liked && 1)}
                    </Button>
                    {!replying && (
                        <Button variant='plain' onClick={() => (account ? setReplying(true) : openAuth())}>
                            {t('Comments.reply')}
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
                            {t('Comments.replies', { count: replies.length })}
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
                        >
                            {account && (
                                <S.Responses>
                                    <div>
                                        <Button
                                            variant='plain'
                                            aria-label={t('Comments.like', { name: reply.name })}
                                            aria-pressed={!!likedReplies['local-' + reply.id]}
                                            onClick={() => onLike('local-' + reply.id)}
                                        >
                                            <ThumbsUp
                                                size={17}
                                                fill={likedReplies['local-' + reply.id] ? 'currentColor' : 'none'}
                                            />
                                            {replyCounts['local-' + reply.id] ||
                                                (likedReplies['local-' + reply.id] && 1)}
                                        </Button>
                                    </div>
                                </S.Responses>
                            )}
                        </Comment>
                    ))}
            </S.Responses>
        </Comment>
    );
}
