import { useState, type SubmitEvent } from 'react';
import { editComment, publish } from '@/server/comments/actions';
import type { CommentDraft, PublishCommentFormProps, PublishStatus } from './types';

/** Пробелы имени заменяются подчёркиваниями, чтобы упоминание оставалось одним словом. */
export function mention(name: string) {
    return '@' + name.trim().replace(/\s+/gu, '_');
}

/**
 * Очищает черновик при отмене или после подтверждения публикации.
 * При истечении сессии открывает вход и сохраняет текст в текущей форме.
 */
export function usePublishComment(
    { postId, original, parentKey, recipient, onCancel, onPublished }: PublishCommentFormProps,
    openAuth: () => void,
): CommentDraft {
    const [status, setStatus] = useState<PublishStatus>('ready');
    const [expanded, setExpanded] = useState(!!parentKey || !!original);
    const [emoji, setEmoji] = useState(false);
    const [body, setBody] = useState(original?.body ?? (recipient ? mention(recipient) + ' ' : ''));
    const pending = status === 'pending';
    const canSubmit =
        !!body.trim() && body.trim() !== original?.body && (!recipient || body.trim() !== mention(recipient));

    function expand() {
        setExpanded(true);
        setStatus('ready');
    }

    function close() {
        setBody('');
        setExpanded(false);
        setEmoji(false);
        setStatus('ready');
        onCancel?.();
    }

    async function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending || !canSubmit) return;
        const form = new FormData(event.currentTarget);
        if (parentKey) form.set('parentKey', parentKey);
        setStatus('pending');
        setEmoji(false);
        const result = await (
            original ? editComment(postId, original.id, original.revision ?? 0, form) : publish(postId, form)
        ).catch(() => ({ status: 'offline' }) as const);
        if (result.status !== 'ok') {
            if (result.status === 'unauthorized') {
                setStatus('ready');
                openAuth();
            } else setStatus(result.status === 'invalid' || result.status === 'limited' ? result.status : 'failed');
            return;
        }
        onPublished(result.comment);
        close();
        setStatus('posted');
    }

    return { body, setBody, status, pending, canSubmit, expanded, expand, emoji, setEmoji, close, submit };
}
