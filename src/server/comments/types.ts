import type { CommentData } from '@/shared/contracts';

/** Только эти поля отправляются в JSONPlaceholder. Локальные связи остаются в SQLite. */
export type Publication = Pick<CommentData, 'name' | 'email' | 'body'>;

/** Успешный пустой список отличается от отсутствующего ресурса и сбоя чтения. */
export type CommentsResult =
    | { readonly status: 'ok'; readonly comments: readonly CommentData[] }
    | { readonly status: 'missing' }
    | { readonly status: 'unavailable' };

/** Ошибки публикации сохраняют введённый текст. Только ok содержит запись с локальным ID. */
export type PublishResult =
    | { readonly status: 'ok'; readonly comment: CommentData }
    | { readonly status: 'limited' }
    | { readonly status: 'invalid' }
    | { readonly status: 'unauthorized' }
    | { readonly status: 'unavailable' };
