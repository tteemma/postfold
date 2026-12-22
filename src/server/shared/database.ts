import 'server-only';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './migrations';

let connection: DatabaseSync | undefined;

/** Один путь определяет расположение SQLite и соседнего каталога локальных фотографий. */
export function databasePath() {
    return process.env.POSTFOLD_AUTH_DB || '.data/accounts.sqlite';
}

/**
 * Лениво открывает общее соединение. При первом обращении создаёт отсутствующие таблицы
 * и обновляет схему профилей и сессий. Перенос самих BLOB выполняет migrateAvatars.
 */
export function database() {
    if (connection) return connection;
    const path = databasePath();
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    const db = new DatabaseSync(path);
    try {
        db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;');
        migrate(db);
        db.prepare('DELETE FROM registrations WHERE expires<=?').run(Date.now());
    } catch (error) {
        console.error(JSON.stringify({ level: 'error', event: 'database_init_failed' }));
        db.close();
        throw error;
    }
    connection = db;
    return db;
}
