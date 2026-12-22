'use server';
import 'server-only';
import { getAccount } from '../auth';
import { database } from '../shared/database';
import { allowAttempt } from '../shared/attempts';
import { postSchema, type Post } from '@/shared/contracts';

/** Без изменений возвращает снимки текущего аккаунта. Пакет добавлений атомарен, null означает отказ. */
export async function bookmarks(expected: number, posts: Post[] = [], remove = false) {
    const account = await getAccount();
    if (
        !account ||
        account.id !== expected ||
        typeof remove !== 'boolean' ||
        !Array.isArray(posts) ||
        posts.length > 500
    )
        return null;
    const db = database();
    if (posts.length) {
        if (!allowAttempt('collection', String(account.id))) return null;
        const parsed = postSchema.array().safeParse(posts);
        if (!parsed.success || parsed.data.some((post) => post.title.length > 1000 || post.body.length > 16000))
            return null;
        const insert = db.prepare('INSERT INTO bookmarks VALUES(?,?,?,?) ON CONFLICT(account_id,post_id) DO NOTHING');
        const drop = db.prepare('DELETE FROM bookmarks WHERE account_id=? AND post_id=?');
        db.exec('BEGIN IMMEDIATE');
        try {
            for (const post of parsed.data.reverse()) {
                if (remove) drop.run(account.id, post.id);
                else insert.run(account.id, post.id, JSON.stringify(post), Date.now());
            }
            db.exec('COMMIT');
        } catch (error) {
            if (db.isTransaction) db.exec('ROLLBACK');
            throw error;
        }
    }
    return db
        .prepare('SELECT snapshot FROM bookmarks WHERE account_id=? ORDER BY created_at DESC,rowid DESC')
        .all(account.id)
        .map((row) => postSchema.parse(JSON.parse(String(row.snapshot))));
}
