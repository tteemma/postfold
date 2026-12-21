'use server';

import { SourceError } from '../shared/json-placeholder';
import { getAccount } from '../auth';
import { hasLocalRoot, saveComment } from './storage';
import { commentFields, publicationFor } from './publication';
import { createComment, findComments } from './repository';
import type { PublishResult } from './types';

/** Проверяет ключ после разбора формы. Ответ можно привязать только к корню в том же посте. */
async function validParent(postId: number, key: string) {
    const [source, raw] = key.split('-');
    const id = Number(raw);
    if (!Number.isSafeInteger(id)) return false;
    if (source === 'remote') return (await findComments(postId))?.some((comment) => comment.id === id);
    return hasLocalRoot(postId, id);
}

/**
 * Сверяет отправителя с текущей сессией, проверяет корень ответа в том же посте
 * и записывает публикацию в SQLite только после подтверждения внешнего API.
 */
export async function publish(postId: number, form: FormData): Promise<PublishResult> {
    if (!Number.isSafeInteger(postId) || postId < 1 || !(form instanceof FormData)) return { status: 'invalid' };
    const result = commentFields.safeParse(Object.fromEntries(form));
    if (!result.success) return { status: 'invalid' };
    const account = await getAccount();
    if (!account || form.get('accountId') !== String(account.id)) return { status: 'unauthorized' };
    const { body, parentKey } = result.data;
    try {
        if (parentKey && !(await validParent(postId, parentKey))) return { status: 'invalid' };
        const confirmed = await createComment(postId, publicationFor(account, body));
        const comment = saveComment(postId, account, confirmed, parentKey);
        return { status: 'ok', comment };
    } catch (error) {
        if (!(error instanceof SourceError)) throw error;
        return { status: 'unavailable' };
    }
}
