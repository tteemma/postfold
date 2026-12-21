import 'server-only';
import { commentSchema, type CommentData } from '@/shared/contracts';
import { postJson, readJson } from '../shared/json-placeholder';
import type { Publication } from './types';

/** Загружает только комментарии API. null обозначает HTTP 404, пустой массив — обсуждение без записей. */
export function findComments(postId: number) {
    return readJson(`/posts/${postId}/comments`, commentSchema.array());
}

/** Для подтверждения POST нужен только ID. Публичные поля остаются такими, какими их отправил сервер. */
export async function createComment(postId: number, publication: Publication): Promise<CommentData> {
    const { id } = await postJson(`/posts/${postId}/comments`, publication, commentSchema.pick({ id: true }));
    return { ...publication, id };
}
