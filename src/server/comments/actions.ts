'use server';

import 'server-only';
import { database } from '../shared/database';
import { allowAttempt } from '../shared/attempts';
import { SourceError } from '../shared/json-placeholder';
import { getAccount } from '../auth';
import { hasLocalRoot, saveComment, updateComment } from './storage';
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
        if (!allowAttempt('comment', String(account.id))) return { status: 'limited' };
        if (parentKey && !(await validParent(postId, parentKey))) return { status: 'invalid' };
        const confirmed = await createComment(postId, publicationFor(account, body));
        const comment = saveComment(postId, account, confirmed, parentKey);
        return { status: 'ok', comment };
    } catch (error) {
        if (!(error instanceof SourceError)) throw error;
        return { status: 'unavailable' };
    }
}

/** Проверяет владельца по сессии, ключ — по источнику. Без ключа возвращает все реакции поста. */
export async function reactions(expected: number, postId: number, key?: string, liked?: boolean) {
    const account = await getAccount();
    if (!account || account.id !== expected || !Number.isSafeInteger(postId) || postId < 1) return null;
    const db = database();
    if (key !== undefined) {
        if (
            typeof key !== 'string' ||
            !/^(remote|local)-[1-9]\d*$/.test(key) ||
            typeof liked !== 'boolean' ||
            !allowAttempt('collection', String(account.id))
        )
            return null;
        const id = Number(key.split('-')[1]);
        if (!Number.isSafeInteger(id)) return null;
        if (liked) {
            const exists = key.startsWith('local-')
                ? db.prepare('SELECT 1 FROM comments WHERE post_id=? AND id=?').get(postId, id)
                : await validParent(postId, key);
            if (!exists) return null;
            db.prepare('INSERT INTO likes VALUES(?,?,?,?) ON CONFLICT DO NOTHING').run(
                account.id,
                postId,
                key,
                Date.now(),
            );
        } else
            db.prepare('DELETE FROM likes WHERE account_id=? AND post_id=? AND comment_key=?').run(
                account.id,
                postId,
                key,
            );
    }
    const rows = db
        .prepare(
            'SELECT comment_key,count(*) AS total,max(account_id=?) AS mine FROM likes WHERE post_id=? GROUP BY comment_key',
        )
        .all(account.id, postId);
    return {
        liked: Object.fromEntries(rows.map((row) => [String(row.comment_key), !!row.mine])),
        totals: Object.fromEntries(rows.map((row) => [String(row.comment_key), Number(row.total)])),
    };
}

/** Меняет локальную публикацию по сессии. Устаревший редактор не перезаписывает новую версию. */
export async function editComment(
    postId: number,
    id: number,
    revision: number,
    form: FormData,
): Promise<PublishResult> {
    if (
        ![postId, id].every((value) => Number.isSafeInteger(value) && value > 0) ||
        !Number.isSafeInteger(revision) ||
        revision < 0 ||
        !(form instanceof FormData)
    )
        return { status: 'invalid' };
    const body = commentFields.shape.body.safeParse(form.get('body'));
    if (!body.success) return { status: 'invalid' };
    const account = await getAccount();
    if (!account || form.get('accountId') !== String(account.id)) return { status: 'unauthorized' };
    if (!allowAttempt('comment', String(account.id))) return { status: 'limited' };
    const comment = updateComment(postId, id, revision, account, body.data);
    return comment ? { status: 'ok', comment } : { status: 'unavailable' };
}
