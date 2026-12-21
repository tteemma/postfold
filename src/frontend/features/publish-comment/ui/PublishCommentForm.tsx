import styled from '@emotion/styled';
import { Smile, UserRound } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Avatar as AccountAvatar, useAccount } from '@/frontend/entities/account';
import { Button, Skeleton } from '@/frontend/shared/ui';
import { publish } from '@/server/comments/actions';
import type { CommentData } from '@/shared/contracts';

type Props = {
    postId: number;
    parentKey?: string;
    onCancel?: () => void;
    onPublished: (comment: CommentData) => void;
};

export function PublishCommentSkeleton() {
    return (
        <Row as='div' aria-hidden='true'>
            <Skeleton width='40px' height='40px' radius='50%' />
            <Skeleton width='min(60%, 340px)' height='16px' />
        </Row>
    );
}

export function PublishCommentForm({ postId, onPublished, parentKey, onCancel }: Props) {
    const reply = !!parentKey;
    const { account, openAuth } = useAccount();
    const [status, setStatus] = useState<'ready' | 'pending' | 'failed' | 'invalid' | 'posted'>('ready');
    const [expanded, setExpanded] = useState(!!reply);
    const [emoji, setEmoji] = useState(false);
    const [body, setBody] = useState('');
    const input = useRef<HTMLTextAreaElement>(null);
    const pending = status === 'pending';
    if (!account)
        return (
            <Guest type='button' onClick={openAuth}>
                <Avatar aria-hidden='true'>
                    <UserRound size={21} />
                </Avatar>
                <Prompt>Add a comment…</Prompt>
            </Guest>
        );

    function close() {
        setBody('');
        setExpanded(false);
        setEmoji(false);
        setStatus('ready');
        onCancel?.();
    }

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending || !body.trim()) return;
        const data = new FormData(event.currentTarget);
        if (parentKey) data.set('parentKey', parentKey);
        setStatus('pending');
        setEmoji(false);
        const result = await publish(postId, data).catch(() => ({ status: 'offline' }) as const);
        if (result.status !== 'ok') {
            if (result.status === 'unauthorized') {
                setStatus('ready');
                openAuth();
            } else setStatus(result.status === 'invalid' ? 'invalid' : 'failed');
            return;
        }
        onPublished(result.comment);
        close();
        setStatus('posted');
    }

    return (
        <Row aria-busy={pending} method='post' onSubmit={submit}>
            <Avatar title={account.name} data-member>
                <AccountAvatar account={account} />
            </Avatar>
            <div>
                <input type='hidden' name='accountId' value={account.id} />
                <Input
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
                    onFocus={() => {
                        setExpanded(true);
                        setStatus('ready');
                    }}
                    onChange={(e) => setBody(e.target.value)}
                />
                {expanded && (
                    <Actions>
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
                                <Pending>
                                    <Skeleton height='100%' radius='40px' />
                                </Pending>
                            )}
                        </Button>
                    </Actions>
                )}
                {emoji && (
                    <Palette>
                        {['😀', '😂', '❤️', '👍', '👏', '🔥', '🎉', '🤔'].map((value) => (
                            <Button
                                key={value}
                                variant='icon'
                                onClick={() => {
                                    const field = input.current!;
                                    const next =
                                        body.slice(0, field.selectionStart) + value + body.slice(field.selectionEnd);
                                    if (next.length > field.maxLength) return;
                                    const cursor = field.selectionStart + value.length;
                                    setBody(next);
                                    setEmoji(false);
                                    field.focus();
                                    requestAnimationFrame(() => field.setSelectionRange(cursor, cursor));
                                }}
                            >
                                {value}
                            </Button>
                        ))}
                    </Palette>
                )}
                <Message role='status' aria-label={pending ? (reply ? 'Posting reply' : 'Posting comment') : undefined}>
                    {status === 'invalid' && 'Enter a non-empty message of up to 2,000 characters.'}
                    {status === 'failed' && 'Could not post. Please try again.'}
                    {status === 'posted' && 'Comment posted.'}
                </Message>
            </div>
        </Row>
    );
}

const Row = styled.form`
    width: 100%;
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr);
    gap: 14px;
    align-items: start;
    margin-bottom: 16px;
    &[aria-hidden] {
        align-items: center;
    }
`;
const Guest = Row.withComponent('button');
const Avatar = styled.span`
    display: grid;
    place-items: center;
    height: 40px;
    border-radius: 50%;
    background: var(--wash);
    text-transform: uppercase;
    font-weight: 600;
    &[data-member] {
        background: var(--ink);
        color: var(--paper);
    }
`;
const Prompt = styled.span`
    text-align: left;
    color: var(--muted);
    padding: 4px 0;
    border-bottom: 1px solid var(--field-border);
`;
const Input = styled.textarea`
    display: block;
    padding: 4px 0;
    background: none;
    border: none;
    border-radius: 0;
    border-bottom: 1px solid var(--field-border);
    width: 100%;
    field-sizing: content;
    max-height: 40vh;
    resize: vertical;
    @supports (field-sizing: content) {
        resize: none;
    }
    &::placeholder {
        color: var(--muted);
    }
    &:focus {
        outline: none;
        border-color: var(--ink);
        box-shadow: 0 1px var(--ink);
    }
`;
const Actions = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
    flex-wrap: wrap;
    button {
        min-height: 38px;
        font-size: 14px;
        border-radius: 40px;
        font-weight: 600;
    }
    button:first-of-type {
        margin-right: auto;
    }
    button[type='submit'] {
        position: relative;
        padding: 0 16px;
        &:disabled {
            background: var(--wash);
            color: var(--muted);
            opacity: 1;
        }
        &:disabled:not([aria-busy='true']) {
            cursor: default;
        }
    }
    button[type='button']:hover {
        background: var(--wash);
    }
    button:nth-of-type(2) {
        padding: 0 10px;
    }
    @media (max-width: 400px) {
        gap: 3px;
        button[type='submit'],
        button:nth-of-type(2) {
            padding: 0 8px;
        }
    }
`;
const Palette = styled.div`
    display: flex;
    flex-wrap: wrap;
    button:hover {
        background: var(--wash);
    }
`;
const Pending = styled.span`
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--paper);
    animation: pf-delayed 120ms step-end;
`;
const Message = styled.div`
    color: var(--muted);
    font-size: 14px;
`;
