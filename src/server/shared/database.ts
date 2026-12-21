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
 * и добавляет поле avatar_key в старые базы. Перенос самих BLOB выполняет migrateAvatars.
 */
export function database() {
    if (connection) return connection;
    const path = databasePath();
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    const db = new DatabaseSync(path);
    db.exec(`
    PRAGMA busy_timeout = 5000;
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
    connection = db;
    return db;
}
