import 'server-only';
import { database } from '../shared/database';
import { discardImage, readImage, storeImage, validKey } from './storage';
import type { ProfileImage } from './types';

/** Некорректный или отсутствующий ключ SQLite не попадает в публичный URL. */
export function avatarUrl(id: number, key: unknown) {
    return typeof key === 'string' && validKey(key, id) ? '/api/' + key : undefined;
}

/** Читает версию, на которую сейчас ссылается аккаунт. Ошибку хранилища отличаем от отсутствия ссылки. */
export async function readAvatar(id: number, file: string) {
    const key = `avatars/${id}/${file}`;
    if (!validKey(key, id) || !database().prepare('SELECT 1 FROM accounts WHERE id=? AND avatar_key=?').get(id, key))
        return null;
    return readImage(key);
}

/**
 * Запись и проверку файла завершаем до захвата блокировки SQLite. Внутри транзакции apply
 * синхронно обновляет ссылки. При ошибке откатываем БД и пытаемся убрать новый объект.
 */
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

/**
 * При undefined меняется только имя. null удаляет ссылку, Buffer задаёт новую фотографию.
 * Старый объект можно удалять только после фиксации изменения ссылки в SQLite.
 */
export async function saveProfile(id: number, name: string, image: ProfileImage) {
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

/**
 * Переносит прежние BLOB по одному. Удаление исходных байтов и замена пустого ключа
 * фиксируются вместе. При конфликте транзакция откатывается, а ранее перенесённые
 * записи не требуют повтора. Таблицу удаляем, только когда в ней не осталось строк.
 */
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
