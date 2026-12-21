import { Smile, UserRound } from 'lucide-react';
import { useRef } from 'react';
import { Avatar as AccountAvatar, useAccount } from '@/frontend/entities/account';
import { Button, Skeleton } from '@/frontend/shared/ui';
import type { PublishCommentFormProps } from '../model/types';
import { usePublishComment } from '../model/usePublishComment';
import * as S from './PublishCommentForm.styles';

const EMOJIS = ['😀', '😂', '❤️', '👍', '👏', '🔥', '🎉', '🤔'];

/** Сохраняет место для формы до загрузки обсуждения. */
export function PublishCommentSkeleton() {
    return (
        <S.Row as='div' aria-hidden='true'>
            <Skeleton width='40px' height='40px' radius='50%' />
            <Skeleton width='min(60%, 340px)' height='16px' />
        </S.Row>
    );
}

/** Приглашает гостя войти или открывает редактор комментария от имени текущего пользователя. */
export function PublishCommentForm(props: PublishCommentFormProps) {
    const reply = !!props.parentKey;
    const account = useAccount((state) => state.account);
    const openAuth = useAccount((state) => state.openAuth);
    const { body, setBody, status, pending, expanded, expand, emoji, setEmoji, close, submit } = usePublishComment(
        props,
        openAuth,
    );
    const input = useRef<HTMLTextAreaElement>(null);

    if (!account)
        return (
            <S.Guest type='button' onClick={openAuth}>
                <S.Avatar aria-hidden='true'>
                    <UserRound size={21} />
                </S.Avatar>
                <S.Prompt>Add a comment…</S.Prompt>
            </S.Guest>
        );

    function insertEmoji(value: string) {
        const field = input.current;
        if (!field) return;
        const next = body.slice(0, field.selectionStart) + value + body.slice(field.selectionEnd);
        if (next.length > field.maxLength) return;
        const cursor = field.selectionStart + value.length;
        setBody(next);
        setEmoji(false);
        field.focus();
        // Восстанавливаем каретку после обновления контролируемого поля.
        requestAnimationFrame(() => field.setSelectionRange(cursor, cursor));
    }

    return (
        <S.Row aria-busy={pending} method='post' onSubmit={submit}>
            <S.Avatar title={account.name} data-member>
                <AccountAvatar account={account} />
            </S.Avatar>
            <div>
                <input type='hidden' name='accountId' value={account.id} />
                <S.Input
                    ref={input}
                    rows={1}
                    aria-label={reply ? 'Reply' : 'Comment'}
                    name='body'
                    placeholder={reply ? 'Write a reply…' : 'Add a comment…'}
                    required
                    maxLength={2000}
                    disabled={pending}
                    autoFocus={reply}
                    value={body}
                    onFocus={expand}
                    onChange={(e) => setBody(e.target.value)}
                />
                {expanded && (
                    <S.Actions>
                        <Button
                            variant='icon'
                            aria-label='Insert emoji'
                            aria-expanded={emoji}
                            disabled={pending}
                            onClick={() => setEmoji(!emoji)}
                        >
                            <Smile size={21} />
                        </Button>
                        <Button variant='plain' disabled={pending} onClick={close}>
                            Cancel
                        </Button>
                        <Button type='submit' aria-busy={pending} disabled={pending || !body.trim()}>
                            {reply ? 'Post reply' : 'Post comment'}
                            {pending && (
                                <S.Pending>
                                    <Skeleton height='100%' radius='40px' />
                                </S.Pending>
                            )}
                        </Button>
                    </S.Actions>
                )}
                {emoji && (
                    <S.Palette>
                        {EMOJIS.map((value) => (
                            <Button key={value} variant='icon' onClick={() => insertEmoji(value)}>
                                {value}
                            </Button>
                        ))}
                    </S.Palette>
                )}
                <S.Message
                    role='status'
                    aria-label={pending ? (reply ? 'Posting reply' : 'Posting comment') : undefined}
                >
                    {status === 'invalid' && 'Enter a non-empty message of up to 2,000 characters.'}
                    {status === 'failed' && 'Could not post. Please try again.'}
                    {status === 'posted' && 'Comment posted.'}
                </S.Message>
            </div>
        </S.Row>
    );
}
