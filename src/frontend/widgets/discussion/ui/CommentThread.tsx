import { useTranslations } from 'next-intl';
import { useState } from 'react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import type { CommentData } from '@/shared/contracts';
import { ChevronDown, ThumbsUp, EllipsisVertical, Pencil } from 'lucide-react';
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
    participants,
    published,
    onToggleReplies,
    hidden,
    onLike,
    likedReplies,
    replyCounts,
    onReply,
    onEdit,
}: CommentThreadProps) {
    const t = useTranslations();
    const account = useAccount((state) => state.account);
    const openAuth = useAccount((state) => state.openAuth);
    const [rootReplying, setRootReplying] = useState(false);
    const [replying, setReplying] = useState<number | null>(null);
    const [expanded, setExpanded] = useState(false);
    const [editing, setEditing] = useState<CommentData[]>([]);
    if (hidden && !rootReplying && !replying && !editing.length) return null;

    function editControls(entry: CommentData) {
        if (!account || entry.author?.id !== account.id) return {};
        const original = editing.find((item) => item.id === entry.id);
        if (original)
            return {
                editor: (
                    <PublishCommentForm
                        postId={id}
                        participants={participants}
                        original={original}
                        onPublished={onEdit}
                        onCancel={() => setEditing((items) => items.filter((item) => item.id !== entry.id))}
                    />
                ),
            };
        return {
            menu: (
                <Dropdown.Root modal={false}>
                    <Dropdown.Trigger asChild>
                        <Button variant='plain' aria-label={t('Comments.actions')}>
                            <EllipsisVertical size={19} />
                        </Button>
                    </Dropdown.Trigger>
                    <Dropdown.Portal>
                        <S.Menu align='end' sideOffset={4}>
                            <Dropdown.Item onSelect={() => setEditing((items) => [...items, entry])}>
                                <Pencil size={16} /> {t('Comments.edit')}
                            </Dropdown.Item>
                        </S.Menu>
                    </Dropdown.Portal>
                </Dropdown.Root>
            ),
        };
    }
    const { comment, liked, replies } = thread;
    function editor(recipient?: string) {
        return (
            <PublishCommentForm
                postId={id}
                parentKey={thread.key}
                participants={participants}
                recipient={recipient}
                onCancel={() => (recipient === undefined ? setRootReplying(false) : setReplying(null))}
                onPublished={(value) => {
                    onReply(value);
                    setExpanded(true);
                }}
            />
        );
    }
    return (
        <Comment
            photo={comment.author ? <Avatar account={comment.author} /> : undefined}
            mine={thread.mine}
            comment={comment}
            {...editControls(comment)}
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
                    {!rootReplying && (
                        <Button variant='plain' onClick={() => (account ? setRootReplying(true) : openAuth())}>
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
                {rootReplying && editor()}
                {(expanded || replying !== null || editing.some((item) => item.parentKey)) &&
                    replies.map((reply) => (
                        <Comment
                            mine={!!account && reply.author?.id === account.id}
                            photo={reply.author ? <Avatar account={reply.author} /> : undefined}
                            key={reply.id}
                            hidden={!expanded}
                            comment={reply}
                            {...editControls(reply)}
                            fresh={published?.id === reply.id}
                        >
                            <S.Responses>
                                <div>
                                    {account && (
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
                                    )}
                                    {!replying && (
                                        <Button
                                            variant='plain'
                                            onClick={() => (account ? setReplying(reply.id) : openAuth())}
                                        >
                                            {t('Comments.reply')}
                                        </Button>
                                    )}
                                </div>
                                {replying === reply.id && editor(reply.name)}
                            </S.Responses>
                        </Comment>
                    ))}
            </S.Responses>
        </Comment>
    );
}
