import { useState, type SubmitEvent } from 'react';
import { publish } from '@/server/comments/actions';
import type { CommentDraft, PublishCommentFormProps, PublishStatus } from './types';

/**
 * Очищает черновик при отмене или после подтверждения публикации.
 * При истечении сессии открывает вход и сохраняет текст в текущей форме.
 */
export function usePublishComment(
    { postId, parentKey, onCancel, onPublished }: PublishCommentFormProps,
    openAuth: () => void,
): CommentDraft {
    const [status, setStatus] = useState<PublishStatus>('ready');
    const [expanded, setExpanded] = useState(!!parentKey);
    const [emoji, setEmoji] = useState(false);
    const [body, setBody] = useState('');
    const pending = status === 'pending';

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
        if (pending || !body.trim()) return;
        const form = new FormData(event.currentTarget);
        if (parentKey) form.set('parentKey', parentKey);
        setStatus('pending');
        setEmoji(false);
        const result = await publish(postId, form).catch(() => ({ status: 'offline' }) as const);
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

    return { body, setBody, status, pending, expanded, expand, emoji, setEmoji, close, submit };
}
