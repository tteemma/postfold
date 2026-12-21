import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { expect, test, vi } from 'vitest';
import { database } from '../shared/database';
import { digest, rotate } from './tokens';

vi.mock('server-only', () => ({}));

test('existing SQLite sessions can be exchanged once up to their original deadline', () => {
    const dir = mkdtempSync(join(tmpdir(), 'postfold-legacy-'));
    const path = join(dir, 'legacy.sqlite');
    vi.stubEnv('POSTFOLD_AUTH_DB', path);
    try {
        const previous = new DatabaseSync(path);
        previous.exec(`
            CREATE TABLE accounts (id INTEGER PRIMARY KEY, name TEXT, email TEXT, salt BLOB, password_hash BLOB);
            INSERT INTO accounts (id,name) VALUES (42,'Reader');
            CREATE TABLE sessions (digest TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL);
        `);
        const expires = Date.now() + 60000;
        const insert = previous.prepare('INSERT INTO sessions VALUES (?,42,?)');
        insert.run(digest('legacy'), expires);
        insert.run(digest('expired'), 0);
        previous.close();
        const db = database();
        expect(rotate(undefined, 'legacy')).toBeUndefined();
        expect(rotate(undefined, undefined, 'expired')).toBeUndefined();
        const pair = rotate(undefined, undefined, 'legacy');
        expect.assert(pair);
        expect(pair).toMatchObject({ expires, accessExpires: expires });
        expect(rotate(undefined, undefined, 'legacy')).toBeUndefined();
        expect(
            db
                .prepare(
                    'SELECT name FROM accounts JOIN sessions ON accounts.id=sessions.account_id WHERE access_digest=?',
                )
                .get(digest(pair.access))?.name,
        ).toBe('Reader');
        db.close();
    } finally {
        vi.unstubAllEnvs();
        rmSync(dir, { recursive: true, force: true });
    }
});
