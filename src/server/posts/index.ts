import 'server-only';
import { SourceError } from '../shared/json-placeholder';
import type { PostPage } from '@/shared/contracts';
import { findCatalog, findPost, findPosts } from './repository';
import type { Reader } from './types';

const PAGE_SIZE = 12;
const FALLBACK_LAST_ID = 100;

/** Запрашивает на одну запись больше, чтобы отличить полную последнюю порцию от промежуточной. */
export async function pageOfPosts(offset: number): Promise<PostPage> {
    const rows = await findPosts(offset, PAGE_SIZE + 1);
    if (!rows) throw new SourceError('Posts endpoint missing');
    return { posts: rows.slice(0, PAGE_SIZE), more: rows.length > PAGE_SIZE };
}

export { findPost as getPost };

/**
 * Каталог подменяет статью только при ошибке чтения. Явный 404 статьи всегда имеет приоритет.
 * Если каталог недоступен или не содержит полученный пост, ссылки опираются на последовательные ID.
 */
export async function getReader(id: number): Promise<Reader | null> {
    const [post, catalog] = await Promise.all([
        findPost(id).catch(onSourceFailure),
        findCatalog().catch(onSourceFailure),
    ]);
    if (post === null) return null;
    const index = catalog?.findIndex((entry) => entry.id === id) ?? -1;
    if (post === undefined && catalog && index < 0) return null;
    const neighbors =
        catalog && index >= 0
            ? {
                  previous: catalog[index - 1]?.id ?? null,
                  next: catalog[index + 1]?.id ?? null,
              }
            : {
                  previous: id > 1 ? id - 1 : null,
                  next: id < FALLBACK_LAST_ID ? id + 1 : null,
              };
    return { post: post ?? catalog?.[index], neighbors, position: index >= 0 ? index + 1 : id };
}

/** Сбой источника оставляет шанс на резервные данные. Неожиданные ошибки передаём вызывающему коду. */
function onSourceFailure(error: unknown) {
    if (!(error instanceof SourceError)) throw error;
    return undefined;
}
