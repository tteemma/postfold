import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { expect, test, vi } from 'vitest';
import { migrate } from './migrations';

vi.mock('server-only', () => ({}));

test('fresh schema enforces ownership and uses expiry indexes after a repeated migration', () => {
    const db = new DatabaseSync(':memory:');
    try {
        migrate(db);
        migrate(db);
        expect(db.prepare('PRAGMA user_version').get()).toEqual({ user_version: 4 });
        expect(() =>
            db.exec("INSERT INTO comments(id,post_id,account_id,parent_key,body) VALUES(1,1,9,NULL,'body')"),
        ).toThrow(/FOREIGN KEY/);
        for (const table of ['sessions', 'attempts']) {
            expect(db.prepare(`EXPLAIN QUERY PLAN DELETE FROM ${table} WHERE expires <= ?`).get(0)?.detail).toContain(
                `${table}_by_expiry`,
            );
        }
    } finally {
        db.close();
    }
});

test('an incompatible schema or newer version never commits a partial migration', () => {
    const db = new DatabaseSync(':memory:');
    try {
        db.exec('CREATE TABLE attempts (digest TEXT PRIMARY KEY)');
        expect(() => migrate(db)).toThrow(/expires/);
        expect(db.isTransaction).toBe(false);
        expect(db.prepare('PRAGMA user_version').get()).toEqual({ user_version: 0 });
        expect(db.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all()).toEqual([{ name: 'attempts' }]);
        db.exec('PRAGMA user_version = 999');
        expect(() => migrate(db)).toThrow(/Unsupported/);
        expect(db.prepare('PRAGMA user_version').get()).toEqual({ user_version: 999 });
    } finally {
        db.close();
    }
});

test('closed backup restores legacy profiles, sessions and threads with stable IDs', () => {
    const dir = mkdtempSync(join(tmpdir(), 'postfold-restore-'));
    const backup = join(dir, 'backup.sqlite');
    const restored = join(dir, 'restored.sqlite');
    try {
        const db = new DatabaseSync(backup);
        try {
            db.exec(`
                CREATE TABLE accounts(id INTEGER PRIMARY KEY,name TEXT,email TEXT,salt BLOB,password_hash BLOB,avatar_key TEXT);
                INSERT INTO accounts VALUES(7,'Reader','reader@example.org',X'AB',X'CD','avatars/7/0123456789abcdef0123456789abcdef.webp');
                CREATE TABLE sessions(digest TEXT PRIMARY KEY,account_id INTEGER REFERENCES accounts(id),expires INTEGER);
                INSERT INTO sessions VALUES('session',7,1234);
                CREATE TABLE comments(id INTEGER PRIMARY KEY,post_id INTEGER,account_id INTEGER REFERENCES accounts(id),parent_key TEXT,body TEXT);
                INSERT INTO comments(id,post_id,account_id,parent_key,body) VALUES(11,42,7,NULL,'root'),(12,42,7,'local-11','reply');
            `);
        } finally {
            db.close();
        }
        copyFileSync(backup, restored);
        const copy = new DatabaseSync(restored);
        try {
            migrate(copy);
            migrate(copy);
            expect(() => copy.exec("INSERT INTO accounts (id,email) VALUES (8,'reader@example.org')")).toThrow(
                /UNIQUE/,
            );
            expect(copy.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
            expect(copy.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
            expect(copy.prepare('SELECT id,post_id,parent_key,body FROM comments ORDER BY id').all()).toEqual([
                { id: 11, post_id: 42, parent_key: null, body: 'root' },
                { id: 12, post_id: 42, parent_key: 'local-11', body: 'reply' },
            ]);
            expect(
                copy
                    .prepare('SELECT id,name,avatar_key,digest,expires FROM accounts JOIN sessions ON account_id=id')
                    .all(),
            ).toEqual([
                {
                    id: 7,
                    name: 'Reader',
                    avatar_key: 'avatars/7/0123456789abcdef0123456789abcdef.webp',
                    digest: 'session',
                    expires: 1234,
                },
            ]);
        } finally {
            copy.close();
        }
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

test('отсутствие уникального ключа счётчиков откатывает обновление даже при наличии всех полей', () => {
    const db = new DatabaseSync(':memory:');
    try {
        db.exec(
            "CREATE TABLE attempts(digest TEXT,total INTEGER,expires INTEGER); INSERT INTO attempts VALUES('test',1,42)",
        );
        expect(() => migrate(db)).toThrow(/ON CONFLICT/);
        expect(db.prepare('PRAGMA user_version').get()).toEqual({ user_version: 0 });
        expect(db.prepare('SELECT * FROM attempts').all()).toEqual([{ digest: 'test', total: 1, expires: 42 }]);
        expect(db.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all()).toEqual([{ name: 'attempts' }]);
    } finally {
        db.close();
    }
});

test('отсутствие связи с аккаунтом не маскируется пустым foreign_key_check', () => {
    const db = new DatabaseSync(':memory:');
    try {
        db.exec(`CREATE TABLE comments(id INTEGER PRIMARY KEY,post_id INTEGER,account_id INTEGER,parent_key TEXT,body TEXT);
 INSERT INTO comments(id,post_id,account_id,parent_key,body) VALUES(1,1,999,NULL,'body')`);
        expect(() => migrate(db)).toThrow(/foreign key/);
        expect(db.prepare('PRAGMA user_version').get()).toEqual({ user_version: 0 });
        expect(db.prepare('SELECT account_id FROM comments').get()).toEqual({ account_id: 999 });
    } finally {
        db.close();
    }
});

test('снимок WAL восстанавливает связи и файлы, повреждённый архив отклоняется', async () => {
    const { execFileSync } = await import('node:child_process');
    const { mkdirSync, writeFileSync, readFileSync } = await import('node:fs');
    const dir = mkdtempSync(join(tmpdir(), 'pf-snapshot-'));
    const file = join(dir, 'live.sqlite');
    const archive = join(dir, 'backup');
    const restored = join(dir, 'restore');
    const photo = 'avatars/1/0123456789abcdef0123456789abcdef.webp';
    const db = new DatabaseSync(file);
    const run = (...args: string[]) =>
        execFileSync(process.execPath, ['scripts/snapshot.mjs', ...args], {
            env: { ...process.env, S3_BUCKET: '' },
            stdio: 'pipe',
        });
    try {
        db.exec('PRAGMA journal_mode=WAL');
        migrate(db);
        mkdirSync(join(dir, 'avatars/1'), { recursive: true });
        writeFileSync(join(dir, photo), 'image');
        db.exec(`INSERT INTO accounts VALUES(1,'Reader','test@example.org',X'00',X'00','${photo}');
 INSERT INTO comments(id,post_id,account_id,parent_key,body) VALUES(1,1,1,NULL,'body'),(2,1,1,'local-1','reply');
 INSERT INTO likes VALUES(1,1,'local-2',1);
 INSERT INTO bookmarks VALUES(1,1,'{}',1);`);
        run('backup', file, archive);
        db.exec('DELETE FROM likes');
        run('restore', archive, restored);
        const copy = new DatabaseSync(join(restored, 'accounts.sqlite'));
        try {
            expect(
                copy
                    .prepare(
                        'SELECT count(*) n FROM likes JOIN bookmarks USING(account_id) JOIN comments USING(account_id)',
                    )
                    .get()?.n,
            ).toBe(2);
            expect(readFileSync(join(restored, photo), 'utf8')).toBe('image');
        } finally {
            copy.close();
        }
        expect(() => run('restore', archive, restored)).toThrow();
        writeFileSync(join(archive, photo), 'broken');
        expect(() => run('restore', archive, join(dir, 'bad'))).toThrow(/Checksum/);
    } finally {
        db.close();
        rmSync(dir, { recursive: true, force: true });
    }
});

test('снимок S3 сохраняет версии аватаров и все обложки, потеря объекта блокирует restore', async () => {
    const { execFile } = await import('node:child_process');
    const { promisify } = await import('node:util');
    const { createServer } = await import('node:http');
    const { readFileSync, unlinkSync } = await import('node:fs');
    const dir = mkdtempSync(join(tmpdir(), 'pf-s3-snapshot-'));
    const file = join(dir, 'live.sqlite');
    const archive = join(dir, 'backup');
    const photo = 'avatars/1/0123456789abcdef0123456789abcdef.webp';
    const server = createServer((req, res) => {
        res.setHeader('content-type', 'image/webp');
        res.end(req.url?.split('?')[0]);
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    try {
        const address = server.address();
        expect.assert(address && typeof address !== 'string');
        const db = new DatabaseSync(file);
        try {
            migrate(db);
            db.exec(`INSERT INTO accounts VALUES(1,'Reader','test@example.org',X'00',X'00','${photo}')`);
        } finally {
            db.close();
        }
        const run = (...args: string[]) =>
            promisify(execFile)(process.execPath, ['scripts/snapshot.mjs', ...args], {
                env: {
                    NODE_ENV: 'test',
                    S3_BUCKET: 'fixtures',
                    S3_ENDPOINT: 'http://127.0.0.1:' + address.port,
                    AWS_REGION: 'us-east-1',
                    AWS_ACCESS_KEY_ID: 'fixture',
                    AWS_SECRET_ACCESS_KEY: 'fixture',
                },
            });
        await run('backup', file, archive);
        const restored = join(dir, 'restored');
        await run('restore', archive, restored);
        expect(readFileSync(join(restored, photo), 'utf8')).toBe('/fixtures/' + photo);
        expect(readFileSync(join(restored, 'covers/1.webp'), 'utf8')).toBe('/fixtures/covers/1.webp');
        unlinkSync(join(archive, photo));
        await expect(run('restore', archive, join(dir, 'bad'))).rejects.toThrow(/ENOENT/);
    } finally {
        server.close();
        rmSync(dir, { recursive: true, force: true });
    }
});
