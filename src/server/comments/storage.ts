import 'server-only';
import type { Account, CommentData } from '@/shared/contracts';
import { database } from '../shared/database';
import { findComments } from './repository';

export async function validParent(postId: number, key: string) {
    const [source, raw] = key.split('-');
    const id = Number(raw);
    if (!Number.isSafeInteger(id)) return false;
    if (source === 'remote') return (await findComments(postId))?.some((comment) => comment.id === id);
    return !!database()
        .prepare('SELECT 1 FROM comments WHERE post_id=? AND id=? AND parent_key IS NULL')
        .get(postId, id);
}

export function saveComment(postId: number, author: Account, confirmed: CommentData, parentKey?: string): CommentData {
    const result = database()
        .prepare('INSERT INTO comments(post_id,account_id,parent_key,body) VALUES (?,?,?,?)')
        .run(postId, author.id, parentKey ?? null, confirmed.body);
    return {
        ...confirmed,
        id: Number(result.lastInsertRowid),
        author,
        parentKey,
    };
}

export function storedComments(postId: number): CommentData[] {
    const rows = database()
        .prepare(
            `
    SELECT c.id,c.body,c.parent_key,a.id AS author_id,a.name,v.image
    FROM comments c JOIN accounts a ON a.id=c.account_id
    LEFT JOIN avatars v ON v.account_id=a.id
    WHERE c.post_id=? ORDER BY c.id
  `,
        )
        .all(postId);
    const authors = new Map<number, Account>();
    return rows.map((row) => {
        const id = Number(row.author_id);
        let author = authors.get(id);
        if (!author) {
            author = { id, name: String(row.name) };
            if (row.image instanceof Uint8Array)
                author.avatar = 'data:image/webp;base64,' + Buffer.from(row.image).toString('base64');
            authors.set(id, author);
        }
        return {
            id: Number(row.id),
            body: String(row.body),
            name: author.name,
            email: `reader-${id}@example.invalid`,
            author,
            parentKey: row.parent_key === null ? undefined : String(row.parent_key),
        };
    });
}
