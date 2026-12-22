import 'server-only';
import type { DatabaseSync } from 'node:sqlite';

/** Версия 1 объединяет исходную схему и обновления старых неверсионированных баз. */
function initialSchema(db: DatabaseSync) {
    db.exec(`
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
    // В ранних базах email мог не иметь ограничения, нужного для ON CONFLICT(email).
    const uniqueEmail = db
        .prepare(
            `
        SELECT 1 FROM pragma_index_list('accounts') AS idx
        WHERE idx."unique" = 1 AND idx.partial = 0
        AND (SELECT count(*) FROM pragma_index_info(idx.name)) = 1
        AND (SELECT name FROM pragma_index_info(idx.name)) = 'email'
    `,
        )
        .get();
    if (!uniqueEmail) db.exec('CREATE UNIQUE INDEX accounts_by_email ON accounts(email)');
    // В старых строках digest остаётся одноразовым ключом обмена до прежнего expires.
    if (!db.prepare("SELECT 1 FROM pragma_table_info('sessions') WHERE name='access_digest'").get())
        db.exec(`
            ALTER TABLE sessions ADD COLUMN access_digest TEXT;
            ALTER TABLE sessions ADD COLUMN access_expires INTEGER;
            ALTER TABLE sessions ADD COLUMN previous_digest TEXT;
            CREATE UNIQUE INDEX sessions_by_access ON sessions(access_digest);
            CREATE INDEX sessions_by_previous ON sessions(previous_digest);
        `);
}

function expiryIndexes(db: DatabaseSync) {
    db.exec(`
        CREATE INDEX attempts_by_expiry ON attempts(expires);
        CREATE INDEX sessions_by_expiry ON sessions(expires);
    `);
}

function userData(db: DatabaseSync) {
    db.exec(`
 CREATE TABLE registrations(email TEXT PRIMARY KEY,name TEXT NOT NULL,salt BLOB NOT NULL,password_hash BLOB NOT NULL,digest TEXT NOT NULL UNIQUE,expires INTEGER NOT NULL);
 CREATE INDEX registrations_by_expiry ON registrations(expires);
 CREATE TABLE bookmarks(account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,post_id INTEGER NOT NULL CHECK(post_id>0),snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),created_at INTEGER NOT NULL,PRIMARY KEY(account_id,post_id));
 CREATE INDEX bookmarks_by_date ON bookmarks(account_id,created_at DESC);
 CREATE TABLE likes(account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,post_id INTEGER NOT NULL CHECK(post_id>0),comment_key TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(account_id,post_id,comment_key));
 CREATE INDEX likes_by_comment ON likes(post_id,comment_key);
 `);
}
function commentRevisions(db: DatabaseSync) {
    db.exec('ALTER TABLE comments ADD COLUMN revision INTEGER NOT NULL DEFAULT 0');
}

// Номер версии соответствует числу применённых шагов. Новые шаги добавляем только в конец.
const migrations = [initialSchema, expiryIndexes, userData, commentRevisions];

/** Применяет все недостающие версии атомарно. Вызывается до первого запроса на новом соединении. */
export function migrate(db: DatabaseSync) {
    db.exec('BEGIN IMMEDIATE');
    try {
        const version = Number(db.prepare('PRAGMA user_version').get()?.user_version);
        if (!Number.isInteger(version) || version < 0 || version > migrations.length)
            throw new Error('Unsupported database version');
        for (const apply of migrations.slice(version)) apply(db);

        // Даже при совпадении версии не принимаем базу без обязательных полей.
        db.prepare('SELECT id,name,email,salt,password_hash,avatar_key FROM accounts');
        db.prepare('SELECT digest,account_id,expires,access_digest,access_expires,previous_digest FROM sessions');
        db.prepare('SELECT id,post_id,account_id,parent_key,body,revision FROM comments');
        db.prepare('SELECT digest,total,expires FROM attempts');
        db.prepare('SELECT email,name,salt,password_hash,digest,expires FROM registrations');
        db.prepare('INSERT INTO registrations(email) VALUES(?) ON CONFLICT(email) DO NOTHING');
        db.prepare('INSERT INTO registrations(digest) VALUES(?) ON CONFLICT(digest) DO NOTHING');
        db.prepare(
            'INSERT INTO bookmarks(account_id,post_id,snapshot,created_at) VALUES(?,?,?,?) ON CONFLICT(account_id,post_id) DO NOTHING',
        );
        db.prepare(
            'INSERT INTO likes(account_id,post_id,comment_key,created_at) VALUES(?,?,?,?) ON CONFLICT(account_id,post_id,comment_key) DO NOTHING',
        );
        // SQLite проверяет уникальность цели ON CONFLICT при подготовке, без записи строк.
        db.prepare('INSERT INTO accounts(email) VALUES (?) ON CONFLICT(email) DO NOTHING');
        db.prepare('INSERT INTO attempts(digest) VALUES (?) ON CONFLICT(digest) DO NOTHING');
        db.prepare('INSERT INTO sessions(digest) VALUES (?) ON CONFLICT(digest) DO NOTHING');
        db.prepare('INSERT INTO sessions(access_digest) VALUES (?) ON CONFLICT(access_digest) DO NOTHING');
        for (const table of ['accounts', 'comments']) {
            const keys = db.prepare('SELECT name,type FROM pragma_table_info(?) WHERE pk > 0').all(table);
            if (keys.length !== 1 || keys[0].name !== 'id' || keys[0].type !== 'INTEGER')
                throw new Error('Incompatible primary key');
        }
        // foreign_key_check проверяет данные только для объявленных связей.
        const owner = db.prepare(`
            SELECT 1 FROM pragma_foreign_key_list(?)
            WHERE "table"='accounts' AND "from"='account_id' AND "to"='id'
        `);
        for (const table of ['comments', 'sessions', 'bookmarks', 'likes']) {
            if (!owner.get(table)) throw new Error('Missing account foreign key');
        }
        if (version < migrations.length) {
            if (db.prepare('PRAGMA foreign_key_check').get()) throw new Error('Database foreign key violation');
            db.exec(`PRAGMA user_version = ${migrations.length}`);
        }
        db.exec('COMMIT');
    } catch (error) {
        if (db.isTransaction) db.exec('ROLLBACK');
        throw error;
    }
}
