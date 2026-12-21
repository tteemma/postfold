import 'server-only';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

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
        db.exec(`
    PRAGMA busy_timeout = 5000;
    BEGIN IMMEDIATE;
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      salt BLOB NOT NULL, password_hash BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY,
      post_id INTEGER NOT NULL,
      account_id INTEGER NOT NULL REFERENCES accounts(id),
      parent_key TEXT,
      body TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS comments_by_post ON comments(post_id);
    CREATE TABLE IF NOT EXISTS sessions (
      digest TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id),
      expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      digest TEXT PRIMARY KEY, total INTEGER NOT NULL, expires INTEGER NOT NULL
    );
  `);
        if (!db.prepare("SELECT 1 FROM pragma_table_info('accounts') WHERE name='avatar_key'").get())
            db.exec('ALTER TABLE accounts ADD COLUMN avatar_key TEXT');
        // В старых строках digest остаётся одноразовым ключом обмена до прежнего expires.
        if (!db.prepare("SELECT 1 FROM pragma_table_info('sessions') WHERE name='access_digest'").get())
            db.exec(`
            ALTER TABLE sessions ADD COLUMN access_digest TEXT;
            ALTER TABLE sessions ADD COLUMN access_expires INTEGER;
            ALTER TABLE sessions ADD COLUMN previous_digest TEXT;
            CREATE UNIQUE INDEX sessions_by_access ON sessions(access_digest);
            CREATE INDEX sessions_by_previous ON sessions(previous_digest);
        `);
        db.exec('COMMIT');
    } catch (error) {
        db.close();
        throw error;
    }
    connection = db;
    return db;
}
