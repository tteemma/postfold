import 'server-only';
import { SourceError } from '../shared/json-placeholder';
import type { PostPage } from '@/shared/contracts';
import { findCatalog, findPost, findPosts } from './repository';

const pageSize = 12;
const fallbackLastId = 100;

export async function pageOfPosts(offset: number): Promise<PostPage> {
    const rows = await findPosts(offset, pageSize + 1);
    if (!rows) throw new SourceError('Posts endpoint missing');
    return { posts: rows.slice(0, pageSize), more: rows.length > pageSize };
}

export { findPost as getPost };

export async function getReader(id: number) {
    const [post, catalog] = await Promise.all([
        findPost(id).catch(onSourceFailure),
        findCatalog().catch(onSourceFailure),
    ]);
    if (post === null) return null;
    const index = catalog?.findIndex((item) => item.id === id) ?? -1;
    if (post === undefined && catalog && index < 0) return null;
    const neighbors =
        catalog && index >= 0
            ? {
                  previous: catalog[index - 1]?.id ?? null,
                  next: catalog[index + 1]?.id ?? null,
              }
            : {
                  previous: id > 1 ? id - 1 : null,
                  next: id < fallbackLastId ? id + 1 : null,
              };
    return { post: post ?? catalog?.[index], neighbors };
}

function onSourceFailure(error: unknown) {
    if (!(error instanceof SourceError)) throw error;
    return undefined;
}
