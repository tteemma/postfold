import { afterAll, afterEach, beforeEach, expect, test, vi } from 'vitest';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { database } from '../shared/database';
import { avatarUrl, migrateAvatars, readAvatar, saveProfile } from './index';
import { storedComments } from '../comments/storage';
const send = vi.hoisted(() => vi.fn());
vi.mock('../shared/s3', () => ({ objectStore: () => ({ send }) }));

vi.mock('server-only', () => ({}));
const dir = mkdtempSync(join(tmpdir(), 'postfold-avatar-'));
const original = Buffer.from('UklGRioAAABXRUJQVlA4IB4AAABwAQCdASoEAAMAAUAmJZwCdAFAAAD+89ra4GRZAAA=', 'base64');

beforeEach(() => {
    vi.stubEnv('POSTFOLD_AUTH_DB', join(dir, 'test.sqlite'));
    vi.stubEnv('S3_BUCKET', '');
    const db = database();
    db.exec(`
 DELETE FROM comments;
 DELETE FROM accounts;
 INSERT INTO accounts(id,name,email,salt,password_hash) VALUES (1,'Alex','private@example.org',X'00',X'00');
 CREATE TABLE IF NOT EXISTS avatars (account_id INTEGER PRIMARY KEY, image BLOB NOT NULL);
 DELETE FROM avatars;
 `);
    db.prepare('INSERT INTO avatars VALUES(1,?)').run(original);
});
afterEach(() => {
    send.mockReset();
    vi.unstubAllEnvs();
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

test('migrates legacy photos once and serves only the current photo without S3', async () => {
    await migrateAvatars();
    const db = database();
    const key = String(db.prepare('SELECT avatar_key FROM accounts').get()?.avatar_key);
    expect(db.prepare("SELECT name FROM sqlite_master WHERE name='avatars'").get()).toBeUndefined();
    expect(readFileSync(join(dir, key))).toEqual(original);
    await migrateAvatars();
    await saveProfile(1, 'New name', undefined);
    db.exec("INSERT INTO comments(post_id,account_id,body) VALUES (1,1,'Hello')");
    expect(storedComments(1)[0].author).toEqual({ id: 1, name: 'New name', avatar: '/api/' + key });
    const file = key.split('/')[2];
    expect(await readAvatar(1, file)).toEqual(original);
    expect(await readAvatar(2, file)).toBeNull();
    expect(await readAvatar(1, '../accounts.sqlite')).toBeNull();
    expect(avatarUrl(1, 'covers/1.webp')).toBeUndefined();
    await saveProfile(1, 'New name', null);
    expect(existsSync(join(dir, key))).toBe(false);
    expect(await readAvatar(1, file)).toBeNull();
});

test('an unsuccessful S3 verification preserves legacy bytes and allows a retry', async () => {
    vi.stubEnv('S3_BUCKET', 'test');
    send.mockResolvedValueOnce({})
        .mockResolvedValueOnce({
            ContentType: 'image/webp',
            Body: { transformToByteArray: async () => Buffer.from('broken') },
        })
        .mockResolvedValueOnce({});
    await expect(migrateAvatars()).rejects.toThrow('verification');
    expect(send).toHaveBeenCalledTimes(3);
    const db = database();
    expect(db.prepare('SELECT avatar_key FROM accounts').get()?.avatar_key).toBeNull();
    expect(db.prepare('SELECT image FROM avatars').get()?.image).toEqual(new Uint8Array(original));
    vi.stubEnv('S3_BUCKET', '');
    await migrateAvatars();
    const key = String(db.prepare('SELECT avatar_key FROM accounts').get()?.avatar_key);
    vi.stubEnv('S3_BUCKET', 'test');
    send.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({});
    await expect(saveProfile(1, 'Wrong name', original)).rejects.toThrow('Offline');
    expect(db.prepare('SELECT name,avatar_key FROM accounts').get()).toMatchObject({ name: 'Alex', avatar_key: key });
});
