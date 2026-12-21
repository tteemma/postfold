import 'server-only';
import { database } from '../shared/database';
import { discardImage, readImage, storeImage, validKey } from './storage';

export function avatarUrl(id: number, key: unknown) {
    return typeof key === 'string' && validKey(key, id) ? '/api/' + key : undefined;
}

export async function readAvatar(id: number, file: string) {
    const key = `avatars/${id}/${file}`;
    if (!validKey(key, id) || !database().prepare('SELECT 1 FROM accounts WHERE id=? AND avatar_key=?').get(id, key))
        return null;
    return readImage(key);
}

async function commitImage(id: number, image: Buffer | null, apply: (key: string | null) => void) {
    const db = database();
    const key = image ? await storeImage(id, image) : null;
    try {
        db.exec('BEGIN IMMEDIATE');
        apply(key);
        db.exec('COMMIT');
    } catch (error) {
        if (db.isTransaction) db.exec('ROLLBACK');
        if (key) await discardImage(key, id);
        throw error;
    }
}

export async function saveProfile(id: number, name: string, image: Buffer | null | undefined) {
    const db = database();
    if (image === undefined) {
        db.prepare('UPDATE accounts SET name=? WHERE id=?').run(name, id);
        return;
    }
    let previous: unknown;
    await commitImage(id, image, (key) => {
        const row = db.prepare('SELECT avatar_key FROM accounts WHERE id=?').get(id);
        if (!row) throw new Error('Missing account');
        previous = row.avatar_key;
        db.prepare('UPDATE accounts SET name=?, avatar_key=? WHERE id=?').run(name, key, id);
    });
    if (typeof previous === 'string') await discardImage(previous, id);
}

export async function migrateAvatars() {
    const db = database();
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='avatars'").get()) return;
    const rows = db.prepare('SELECT account_id FROM avatars').all();
    for (const row of rows) {
        const id = Number(row.account_id);
        const source = db.prepare('SELECT image FROM avatars WHERE account_id=?').get(id);
        if (!(source?.image instanceof Uint8Array)) continue;
        const bytes = Buffer.from(source.image);
        await commitImage(id, bytes, (key) => {
            const removed = db.prepare('DELETE FROM avatars WHERE account_id=? AND image=?').run(id, bytes);
            const updated = db
                .prepare('UPDATE accounts SET avatar_key=? WHERE id=? AND avatar_key IS NULL')
                .run(key, id);
            if (!removed.changes || !updated.changes) throw new Error('Avatar changed during migration');
        });
    }
    if (!db.prepare('SELECT 1 FROM avatars LIMIT 1').get()) db.exec('DROP TABLE avatars');
}
