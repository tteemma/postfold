import { useTranslations } from 'next-intl';
import { Smile, UserRound } from 'lucide-react';
import { useRef, useState } from 'react';
import { Avatar as AccountAvatar, useAccount } from '@/frontend/entities/account';
import { Button, Skeleton } from '@/frontend/shared/ui';
import { EMOJIS } from '../config/const';
import type { PublishCommentFormProps } from '../model/types';
import { mention, usePublishComment } from '../model/usePublishComment';
import * as S from './PublishCommentForm.styles';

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
    const t = useTranslations();
    const editing = !!props.original;
    const reply = !!props.parentKey;
    const account = useAccount((state) => state.account);
    const openAuth = useAccount((state) => state.openAuth);
    const { body, setBody, status, pending, canSubmit, expanded, expand, emoji, setEmoji, close, submit } =
        usePublishComment(props, openAuth);
    const input = useRef<HTMLTextAreaElement>(null);

    const [caret, setCaret] = useState<number | null>(null);
    const [selected, setSelected] = useState(0);
    const query = caret === null ? undefined : body.slice(0, caret).match(/(?:^|\s)@([^\s@]*)$/u)?.[1];
    const options =
        query === undefined || !expanded || pending
            ? []
            : (props.participants ?? [])
                  .filter((name) =>
                      mention(name)
                          .toLowerCase()
                          .startsWith('@' + query.toLowerCase()),
                  )
                  .slice(0, 6);
    const active = selected < options.length ? selected : 0;

    function tag(name: string) {
        if (caret === null || query === undefined || !input.current) return;
        const before = body.slice(0, caret - query.length - 1) + mention(name) + ' ';
        const next = before + body.slice(caret);
        if (next.length > input.current.maxLength) return;
        setBody(next);
        setCaret(null);
        input.current.focus();
        requestAnimationFrame(() => input.current?.setSelectionRange(before.length, before.length));
    }

    if (!account)
        return (
            <S.Guest type='button' onClick={openAuth}>
                <S.Avatar aria-hidden='true'>
                    <UserRound size={21} />
                </S.Avatar>
                <S.Prompt>{t('Comments.add')}</S.Prompt>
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
        <S.Row
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setCaret(null);
            }}
            aria-busy={pending}
            method='post'
            onSubmit={submit}
        >
            <S.Avatar title={account.name} data-member>
                <AccountAvatar account={account} />
            </S.Avatar>
            <div>
                <input type='hidden' name='accountId' value={account.id} />
                <S.Input
                    ref={input}
                    rows={1}
                    aria-label={editing ? t('Comments.edit') : reply ? t('Comments.replyField') : t('Comments.field')}
                    name='body'
                    placeholder={reply ? t('Comments.writeReply') : t('Comments.add')}
                    required
                    maxLength={2000}
                    disabled={pending}
                    autoFocus={reply || editing}
                    value={body}
                    onFocus={({ currentTarget }) => {
                        expand();
                        if (props.recipient && body === mention(props.recipient) + ' ')
                            currentTarget.setSelectionRange(body.length, body.length);
                    }}
                    onChange={(e) => {
                        setBody(e.target.value);
                        setCaret(e.target.selectionStart);
                        setSelected(0);
                    }}
                    onClick={() => setCaret(null)}
                    onKeyDown={(event) => {
                        if (event.nativeEvent.isComposing) return;
                        if (!options.length) {
                            if (editing && event.key === 'Escape' && !pending) close();
                            return;
                        }
                        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                            event.preventDefault();
                            setSelected(
                                (active + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length,
                            );
                        } else if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            tag(options[active]);
                        } else if (['Escape', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key))
                            setCaret(null);
                    }}
                />
                {options.length > 0 && (
                    <S.Suggestions>
                        {options.map((name, index) => (
                            <Button
                                variant='plain'
                                key={name}
                                data-active={index === active}
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => tag(name)}
                            >
                                {mention(name)}
                            </Button>
                        ))}
                    </S.Suggestions>
                )}
                {expanded && (
                    <S.Actions>
                        <Button
                            variant='icon'
                            aria-label={t('Comments.emoji')}
                            aria-expanded={emoji}
                            disabled={pending}
                            onClick={() => {
                                setCaret(null);
                                setEmoji(!emoji);
                            }}
                        >
                            <Smile size={21} />
                        </Button>
                        <Button variant='plain' disabled={pending} onClick={close}>
                            {t('Common.cancel')}
                        </Button>
                        <Button type='submit' aria-busy={pending} disabled={pending || !canSubmit}>
                            {editing ? t('Comments.saveEdit') : reply ? t('Comments.postReply') : t('Comments.post')}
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
                    aria-label={pending ? (reply ? t('Comments.postingReply') : t('Comments.posting')) : undefined}
                >
                    {status === 'invalid' && t('Comments.invalid')}
                    {status === 'limited' && t('Account.tooMany')}
                    {status === 'failed' && t(editing ? 'Comments.editFailed' : 'Comments.failed')}
                    {status === 'posted' && t('Comments.posted')}
                </S.Message>
            </div>
        </S.Row>
    );
}
