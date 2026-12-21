import 'server-only';
import { SourceError } from '../shared/json-placeholder';
import { storedComments } from './storage';
import { findComments } from './repository';
import type { CommentsResult } from './types';

/**
 * Сначала идут записи API, затем локальные в порядке их ID. Ошибка API и 404
 * не подменяются частичным списком. Ошибку SQLite обрабатывает вызывающая страница.
 */
export async function getComments(postId: number): Promise<CommentsResult> {
    try {
        const comments = await findComments(postId);
        if (comments === null) return { status: 'missing' };
        return { status: 'ok', comments: [...comments, ...storedComments(postId)] };
    } catch (error) {
        if (!(error instanceof SourceError)) throw error;
        return { status: 'unavailable' };
    }
}
