import 'server-only';
import { avatarUrl } from '../avatars';
import type { Account, CommentData } from '@/shared/contracts';
import { database } from '../shared/database';
import { publicationFor } from './publication';

/** Поиск в пределах поста исключает ответы на ответы и перенос веток между постами. */
export function hasLocalRoot(postId: number, id: number) {
    return !!database()
        .prepare('SELECT 1 FROM comments WHERE post_id=? AND id=? AND parent_key IS NULL')
        .get(postId, id);
}

/** ID ответа API может повторяться. Для веток и ссылок используем только новый ID SQLite. */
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

/**
 * Восстанавливает локальные комментарии и ответы в порядке записи.
 * JOIN подставляет актуальный профиль автора, не извлекая регистрационный email.
 */
export function storedComments(postId: number): CommentData[] {
    const rows = database()
        .prepare(
            `
    SELECT c.id,c.body,c.revision,c.parent_key,a.id AS author_id,a.name,a.avatar_key
    FROM comments c JOIN accounts a ON a.id=c.account_id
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
            author.avatar = avatarUrl(id, row.avatar_key);
            authors.set(id, author);
        }
        return {
            id: Number(row.id),
            ...(row.revision ? { revision: Number(row.revision) } : {}),
            ...publicationFor(author, String(row.body)),
            author,
            parentKey: row.parent_key === null ? undefined : String(row.parent_key),
        };
    });
}

/** Обновляет только текущую версию собственной записи, сохраняя автора и ветку. */
export function updateComment(
    postId: number,
    id: number,
    revision: number,
    author: Account,
    body: string,
): CommentData | undefined {
    const row = database()
        .prepare(
            `
        UPDATE comments SET body=?, revision=revision+1
        WHERE post_id=? AND id=? AND account_id=? AND revision=? AND body<>?
        RETURNING parent_key, revision
    `,
        )
        .get(body, postId, id, author.id, revision, body);
    if (!row) return;
    return {
        id,
        author,
        ...publicationFor(author, body),
        revision: Number(row.revision),
        parentKey: row.parent_key === null ? undefined : String(row.parent_key),
    };
}
